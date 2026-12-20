import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-09 - Two quick messages keep their order
// Technique: EP valid (ordering) | Data: 'first <ts>' then 'second <ts>'
// Expected: 'second' bubble is after 'first'
try {
	String t = '' + System.currentTimeMillis()
	SB.openChat()
	SB.type(SB.COMPOSER, 'first ' + t + '\n')
	SB.type(SB.COMPOSER, 'second ' + t + '\n')
	SB.expectLastMine('second ' + t)
} finally {
	SB.close()
}
