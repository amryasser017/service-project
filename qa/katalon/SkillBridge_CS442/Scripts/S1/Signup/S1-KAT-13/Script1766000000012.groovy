import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-13 - Empty name
// Technique: BVA 0 | Data: name=''
// Expected: Alert 'Name must have at least 2 characters'
try {
	SB.register('', SB.uniqueEmail('kat13'), 'Welcome2026')
	SB.expectText(SB.ERROR, 'at least 2 characters')
} finally {
	SB.close()
}
