import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-08 - Message of 3999 characters (with spaces)
// Technique: BVA max-1 (3999) | Data: 'ab ' x 1333
// Expected: Delivered
try {
	SB.openChat()
	SB.fill(SB.COMPOSER, 'ab ' * 1333)
	SB.click(SB.SEND)
	SB.expectLastMine('ab ab ab')
} finally {
	SB.close()
}
