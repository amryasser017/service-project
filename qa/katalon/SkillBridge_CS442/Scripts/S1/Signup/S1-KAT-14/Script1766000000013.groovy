import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-14 - Password of exactly 128 characters (letters + digits)
// Technique: BVA max (128) | Data: 'a1' x 64
// Expected: Account created; /onboarding
try {
	SB.register('Katalon Tester', SB.uniqueEmail('kat14'), 'a1' * 64)
	SB.expectUrl('/onboarding')
} finally {
	SB.close()
}
